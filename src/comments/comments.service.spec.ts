import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { PostsService } from '../posts/posts.service';
import { Comment } from '../schemas/comment/comment.schema';
import { UsersService } from '../users/users.service';
import { CommentsService } from './comments.service';

const COMMENT_ID = '665f1f77bcf86cd799439013';

describe('CommentsService', () => {
  let service: CommentsService;
  const model = { findById: jest.fn(), findByIdAndDelete: jest.fn() };
  const posts = { updateStats: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();
    model.findById.mockResolvedValue({ postId: 'post', user: { id: 'autor' } });

    const module = await Test.createTestingModule({
      providers: [
        CommentsService,
        { provide: getModelToken(Comment.name), useValue: model },
        { provide: UsersService, useValue: {} },
        { provide: PostsService, useValue: posts },
      ],
    }).compile();

    service = module.get(CommentsService);
  });

  it('deleta o comentário e desconta do contador do post', async () => {
    await service.delete(COMMENT_ID, 'autor');

    expect(model.findByIdAndDelete).toHaveBeenCalledWith(COMMENT_ID);
    expect(posts.updateStats).toHaveBeenCalledWith('post', 'comment', -1);
  });

  it('só o autor pode deletar', async () => {
    await expect(service.delete(COMMENT_ID, 'outro')).rejects.toThrow(
      ForbiddenException,
    );
    expect(model.findByIdAndDelete).not.toHaveBeenCalled();
  });

  it('recusa um id inválido', async () => {
    await expect(service.delete('123', 'autor')).rejects.toThrow(
      BadRequestException,
    );
  });
});
